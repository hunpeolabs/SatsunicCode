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
List<Object> a=list(d.get("graph"));int[] color=new int[a.size()];for(int start=0;start<a.size();start++)if(color[start]==0){List<Integer> q=new ArrayList<>();q.add(start);color[start]=1;for(int i=0;i<q.size();i++){int u=q.get(i);for(long raw:arr(a.get(u))){int v=(int)raw;if(color[v]==color[u])return false;if(color[v]==0){color[v]=-color[u];q.add(v);}}}}return true;
    }
}
