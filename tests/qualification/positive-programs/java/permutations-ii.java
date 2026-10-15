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
long[] a=arr(d.get("values"));List<Object> out=new ArrayList<>();List<Long> path=new ArrayList<>();boolean[] used=new boolean[a.length];class DFS{void go(){if(path.size()==a.length){out.add(new ArrayList<>(path));return;}Set<Long> seen=new HashSet<>();for(int i=0;i<a.length;i++)if(!used[i]&&seen.add(a[i])){used[i]=true;path.add(a[i]);go();path.remove(path.size()-1);used[i]=false;}}}new DFS().go();return out;
    }
}
