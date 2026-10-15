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
int n=(int)num(d.get("n")),k=(int)num(d.get("k"));List<Object> out=new ArrayList<>();List<Integer> path=new ArrayList<>();class DFS{void go(int start){if(path.size()==k){out.add(new ArrayList<>(path));return;}for(int x=start;x<=n-(k-path.size())+1;x++){path.add(x);go(x+1);path.remove(path.size()-1);}}}new DFS().go(1);return out;
    }
}
