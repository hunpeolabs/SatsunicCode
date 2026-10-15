import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[] a=arr(d.get("values"));Arrays.sort(a);List<Object> out=new ArrayList<>();List<Long> path=new ArrayList<>();class DFS{void go(int start,long rem){if(rem==0){out.add(new ArrayList<>(path));return;}for(int i=start;i<a.length&&a[i]<=rem;i++){if(i>start&&a[i]==a[i-1])continue; path.add(a[i]);go(i+1,rem-a[i]);path.remove(path.size()-1);}}}new DFS().go(0,num(d.get("target")));return out;
    }
}
