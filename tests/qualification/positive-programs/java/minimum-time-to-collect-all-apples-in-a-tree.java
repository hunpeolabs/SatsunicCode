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
int n=(int)num(d.get("n"));List<List<Integer>>g=new ArrayList<>();for(int i=0;i<n;i++)g.add(new ArrayList<>());for(Object raw:list(d.get("edges"))){long[]e=arr(raw);g.get((int)e[0]).add((int)e[1]);g.get((int)e[1]).add((int)e[0]);}int[]parent=new int[n];Arrays.fill(parent,-1);List<Integer>order=new ArrayList<>();order.add(0);parent[0]=0;for(int i=0;i<order.size();i++){int at=order.get(i);for(int v:g.get(at))if(parent[v]<0){parent[v]=at;order.add(v);}}boolean[]needed=new boolean[n];for(int i=0;i<n;i++)needed[i]=(Boolean)list(d.get("hasApple")).get(i);int out=0;for(int i=order.size()-1;i>0;i--){int at=order.get(i);if(needed[at]){out+=2;needed[parent[at]]=true;}}return out;
    }
}
